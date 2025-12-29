// Input validation utilities using express-validator
import { body, param, query, validationResult } from 'express-validator';
import { config } from './config.js';

// Validation middleware - runs all validators and returns errors
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false, 
      error: 'Validation failed', 
      details: errors.array() 
    });
  }
  next();
};

// Command validation rules
export const validateCommandCreation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Command name is required')
    .isLength({ min: 1, max: config.maxCommandNameLength })
    .withMessage(`Command name must be between 1 and ${config.maxCommandNameLength} characters`)
    .matches(/^[a-zA-Z0-9_-]+$/).withMessage('Command name can only contain letters, numbers, hyphens, and underscores'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: config.maxDescriptionLength })
    .withMessage(`Description must not exceed ${config.maxDescriptionLength} characters`),
  
  body('conditions')
    .optional()
    .isObject().withMessage('Conditions must be an object'),
];

export const validateCommandUpdate = [
  param('commandName')
    .trim()
    .notEmpty().withMessage('Command name is required'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: config.maxDescriptionLength })
    .withMessage(`Description must not exceed ${config.maxDescriptionLength} characters`),
  
  body('conditions')
    .optional()
    .isObject().withMessage('Conditions must be an object'),
];

export const validateServerId = [
  param('serverId')
    .notEmpty().withMessage('Server ID is required')
    .matches(/^\d+$/).withMessage('Server ID must be a valid Discord ID'),
];

export const validateCommandName = [
  param('commandName')
    .trim()
    .notEmpty().withMessage('Command name is required'),
];
