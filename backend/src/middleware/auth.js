import jwt from "jsonwebtoken";
import db from "../config/db.js";

export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication required" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired access token" });
  }

  try {
    const [rows] = await db.query(
      "SELECT u.id,u.name,u.email,u.role,u.department_id,e.id employee_id,d.name department_name FROM users u LEFT JOIN employees e ON e.user_id=u.id LEFT JOIN departments d ON d.id=u.department_id WHERE u.id=? AND u.is_active=1",
      [payload.sub],
    );

    if (!rows[0]) {
      return res
        .status(401)
        .json({ success: false, message: "Account unavailable" });
    }

    req.user = rows[0];
    return next();
  } catch (error) {
    // Database outages are server failures, not authentication failures.
    return next(error);
  }
}

export const allow =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({
          success: false,
          message: "You do not have permission to perform this action",
        });
