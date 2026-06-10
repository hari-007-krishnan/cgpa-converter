/**
 * JWT Token Generation Utility
 * Generates JSON Web Tokens with a 7-day expiration period.
 */

const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'supersecretjwtkeycgpaanalyzer12345',
    { expiresIn: '7d' }
  );
};

module.exports = generateToken;
