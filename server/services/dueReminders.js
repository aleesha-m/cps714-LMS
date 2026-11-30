import Loan from "../models/Loan.js";
import Notification from "../models/Notification.js";

const SOON_MS = 2 * 24 * 60 * 60 * 1000; // "due soon" = within the next 2 days

// Make sure a member has a notification for each of their open loans that is due
// soon or past due. Safe to call as often as you like: every reminder is created
// once per loan (the unique key includes the reminder type), and it stays in the
// member's list after they read it or return the book.
export async function syncDueReminders(profileId, now = new Date()) {
    const loans = await Loan.find({ user_id: profileId, return_date: null }).lean();
    const reminders = [];

    for (const loan of loans) {
        const untilDue = new Date(loan.due_date).getTime() - now.getTime();
        if (untilDue < 0) {
            reminders.push({ kind: "overdue", loan, message: "This book is past due. Please return it as soon as you can." });
        } else if (untilDue <= SOON_MS) {
            reminders.push({ kind: "due_soon", loan, message: "This book is due back soon." });
        }
    }

    await Promise.all(reminders.map(async ({ kind, loan, message }) => {
        try {
            await Notification.updateOne(
                // loan_id is prefixed with the type so it can't clash with the
                // "wishlist book is available" notification for the same loan.
                { user_id: profileId, loan_id: `${kind}:${loan.loan_id}` },
                { $setOnInsert: { ISBN: loan.ISBN, kind, message, createdAt: now, readAt: null } },
                { upsert: true }
            );
        } catch (error) {
            // Two requests creating the same reminder at once: the loser can be ignored.
            if (error.code !== 11000) throw error;
        }
    }));
}
