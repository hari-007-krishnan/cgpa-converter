/**
 * Admin Middleware
 * Restricts access to API routes to users with role "admin". Assumes req.user is populated by protect middleware.
 */

const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.',
    });
  }
};

module.exports = { admin };
