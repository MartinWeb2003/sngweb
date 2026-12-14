import "server-only";
import { createHash } from "node:crypto";

/**
 * Secret test orders: typing the test code as the recipient (or customer) name makes the order cost
 * TEST_PRICE (0,50 €, Stripe's minimum) and labels it TEST everywhere, so the whole payment flow can be tried with real money for a
 * few cents. Only the code's SHA-256 is stored here, so the code itself isn't readable in the repo.
 * Change the code: node -e "console.log(require('crypto').createHash('sha256').update('newcode').digest('hex'))"
 */
const TEST_CODE_SHA256 = "6b0de80ec1839858e7b858f313d4283c00b35c38005d5d5d49001a7bebfaba98";

const isTestName = (name?: string | null) =>
  !!name && createHash("sha256").update(name.trim().toLowerCase()).digest("hex") === TEST_CODE_SHA256;

/** Works with the form payload (recipientName/customerName) and saved rows (recipient_name/customer_name). */
export const isTestOrder = (o: { recipientName?: string | null; customerName?: string | null; recipient_name?: string | null; customer_name?: string | null }) =>
  isTestName(o.recipientName ?? o.recipient_name) || isTestName(o.customerName ?? o.customer_name);
