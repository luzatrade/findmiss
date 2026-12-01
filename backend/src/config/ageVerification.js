function isAgeVerificationRequired() {
  return process.env.AGE_VERIFICATION_REQUIRED !== 'false';
}

module.exports = { isAgeVerificationRequired };