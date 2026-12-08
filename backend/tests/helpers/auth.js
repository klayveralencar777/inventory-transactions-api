import jwt from "jsonwebtoken";

export const USER_ID = "11111111-1111-4111-8111-111111111111";

export function authHeader(userId = USER_ID) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "1h" });
  return `Bearer ${token}`;
}
