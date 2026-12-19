// ORD-YYYYMMDD-XXXXXX: date plus 6 random characters (about a billion per day, no 0/O or 1/I),
// so clashes are very rare; orderService tries again if one happens.
import crypto from "crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const generateOrderNumber = () => {
  const now = new Date();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  let tail = "";
  for (let i = 0; i < 6; i++) tail += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return `ORD-${date}-${tail}`;
};
