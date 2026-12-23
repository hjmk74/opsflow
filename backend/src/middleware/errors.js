export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
}

export function errorHandler(err, req, res, next) {
  console.error("BACKEND ERROR:", err);

  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "This Employee ID or Email already exists.",
    });
  }

  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({
      success: false,
      message: "Selected department does not exist.",
    });
  }

  if (
    err.code === "ER_BAD_NULL_ERROR" ||
    err.code === "ER_NO_DEFAULT_FOR_FIELD"
  ) {
    return res.status(400).json({
      success: false,
      message: "A required database field is missing.",
    });
  }

  const status = err.status || 500;

  res.status(status).json({
    success: false,
    message:
      status === 500
        ? "An unexpected server error occurred. Check backend logs."
        : err.message,
  });
}
