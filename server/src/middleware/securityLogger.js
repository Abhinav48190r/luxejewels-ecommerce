const securityLogger = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    // Log 401/403 events
    if (res.statusCode === 401 || res.statusCode === 403) {
      console.warn("🔒 Security event:", {
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        ip: req.ip,
        userAgent: req.get("user-agent")?.substring(0, 80),
        timestamp: new Date().toISOString(),
      });
    }

    // Log account lockouts
    if (
      body?.message?.includes("Account locked") ||
      body?.message?.includes("Too many failed") ||
      body?.message?.includes("Account has been locked")
    ) {
      console.warn("🔒 Account lockout triggered:", {
        path: req.originalUrl,
        ip: req.ip,
        timestamp: new Date().toISOString(),
      });
    }

    return originalJson(body);
  };

  next();
};

export default securityLogger;
