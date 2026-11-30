import Book from "../models/Book.js";
import Loan from "../models/Loan.js";
import Member from "../models/Member.js";
import Notification from "../models/Notification.js";
import ReadingGoal from "../models/ReadingGoal.js";
import Reservation from "../models/Reservation.js";
import Session from "../models/Session.js";
import User from "../models/User.js";
import Wishlist from "../models/Wishlist.js";

// Tell everyone who wishlisted a book that it just came back.
export async function notifyWishlistAvailable(loan, { excludeUserId } = {}) {
    const entries = await Wishlist.find({ ISBN: loan.ISBN }).select("user_id").lean();
    const recipients = entries.filter(({ user_id }) => user_id !== excludeUserId);
    if (recipients.length === 0) return;

    await Notification.insertMany(recipients.map(({ user_id }) => ({
        user_id,
        ISBN: loan.ISBN,
        loan_id: loan.loan_id,
        message: "A book on your wishlist is available now."
    })), { ordered: false });
}

// Close every open loan for this member and put the books back on the shelf.
// Returns how many books were released.
export async function releaseLoans(profileId) {
    const openLoans = await Loan.find({ user_id: profileId, return_date: null });
    let released = 0;

    for (const open of openLoans) {
        // Atomic: skips a loan that was returned a moment ago.
        const loan = await Loan.findOneAndUpdate(
            { loan_id: open.loan_id, return_date: null },
            { return_date: new Date() },
            { new: true }
        );
        if (!loan) continue;

        await Book.updateOne({ ISBN: loan.ISBN }, { available: true });
        await notifyWishlistAvailable(loan, { excludeUserId: profileId });
        released += 1;
    }

    return released;
}

// Permanently delete a member account.
// Order matters: books are released first, so a failure part-way never leaves a
// book stuck on loan to an account that no longer exists.
//   - open loans are closed and the books become available again
//   - reservations, wishlist, notifications and reading goal are deleted
//   - sessions and the login account are deleted, so they can no longer sign in
//   - the member profile is deleted
// Finished loans are kept (anonymous once the account is gone) for circulation stats.
export async function deleteMemberAccount(profileId) {
    const releasedBooks = await releaseLoans(profileId);

    await Promise.all([
        Reservation.deleteMany({ user_id: profileId }),
        Wishlist.deleteMany({ user_id: profileId }),
        Notification.deleteMany({ user_id: profileId }),
        ReadingGoal.deleteMany({ user_id: profileId })
    ]);

    const user = await User.findOne({ profile_id: profileId });
    if (user) {
        await Session.deleteMany({ user: user._id });
        await User.deleteOne({ _id: user._id });
    }
    await Member.deleteOne({ user_id: profileId });

    return { releasedBooks };
}
