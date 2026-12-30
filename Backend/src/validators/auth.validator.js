/* *************************************************** */
/* Inventory management system                         */
/* Validation registration, login, password changes    */
/* File: #src/validators/auth.validator.js             */
/* *************************************************** */

import Joi from "joi";

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).required(),
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string()
    .pattern(passwordPattern)
    .required()
    .messages({
      "string.pattern.base": "Password must be at least 8 characters and include uppercase, lowercase, and a number",
    }),
  confirmPassword: Joi.string().valid(Joi.ref("password")).required().messages({
    "any.only": "Passwords do not match",
  }),
});

export const loginSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().required(),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string()
    .pattern(passwordPattern)
    .invalid(Joi.ref("currentPassword"))
    .required()
    .messages({
      "string.pattern.base": "New password must be at least 8 characters and include uppercase, lowercase, and a number",
      "any.invalid": "New password must be different from the current password",
    }),
  confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
    "any.only": "Passwords do not match",
  }),
});

export const validateRegistration = (data) =>
  registerSchema.validate(data, { abortEarly: false, stripUnknown: true });

export const validateLogin = (data) =>
  loginSchema.validate(data, { abortEarly: false, stripUnknown: true });

export const validatePasswordChange = (data) =>
  changePasswordSchema.validate(data, { abortEarly: false, stripUnknown: true });

export default {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  validateRegistration,
  validateLogin,
  validatePasswordChange,
};


