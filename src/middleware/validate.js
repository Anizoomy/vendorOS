function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(422).json({
        success: false,
        message: 'Validation failed.',
        errors: error.details.map((err) => ({
          field:   err.path.join('.'),
          message: err.message.replace(/['"]/g, ''),
        })),
      });
    }

    next();
  };
}

module.exports = validate;