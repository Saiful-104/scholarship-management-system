const createRoleVerifier = (
  role,
  usersCollection,
  accessDeniedMessage = "Forbidden Access",
) => async (req, res, next) => {
  try {
    const user = await usersCollection.findOne({ email: req.tokenEmail });
    if (user?.role !== role) {
      return res.status(403).send({
        success: false,
        message: accessDeniedMessage,
      });
    }

    return next();
  } catch (error) {
    console.error(`Role lookup failed for ${role} access:`, error);
    return res.status(500).send({
      success: false,
      message: "Unable to verify user role",
    });
  }
};

const findAuthenticatedUserRole = async (userEmail, usersCollection) => {
  const user = await usersCollection.findOne({ email: userEmail });
  return user?.role || "student";
};

module.exports = { createRoleVerifier, findAuthenticatedUserRole };
