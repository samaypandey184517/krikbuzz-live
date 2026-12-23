import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import { ALLOWED_BUCKETS } from '../models/Prediction.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validateSignupBody(req, _res, next) {
  const raw = req.body && typeof req.body === 'object' ? req.body : {};
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const email = normalizeEmail(raw.email);
  const password = typeof raw.password === 'string' ? raw.password : '';
  const details = [];

  if (!name || name.length < 2 || name.length > 60) {
    details.push('Name must be between 2 and 60 characters.');
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    details.push('A valid email address is required.');
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    details.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }

  if (details.length > 0) {
    return next(new AppError(details[0], 400, 'VALIDATION_ERROR', details));
  }

  // Pick only allowlisted fields so role/stats cannot be mass-assigned.
  req.validatedBody = { name, email, password };
  return next();
}

export function validateLoginBody(req, _res, next) {
  const raw = req.body && typeof req.body === 'object' ? req.body : {};
  const email = normalizeEmail(raw.email);
  const password = typeof raw.password === 'string' ? raw.password : '';
  const details = [];

  if (!email || !EMAIL_REGEX.test(email)) {
    details.push('A valid email address is required.');
  }
  if (!password) {
    details.push('Password is required.');
  }

  if (details.length > 0) {
    return next(new AppError(details[0], 400, 'VALIDATION_ERROR', details));
  }

  req.validatedBody = { email, password };
  return next();
}

export function validateObjectIdParam(paramName) {
  return (req, _res, next) => {
    const value = req.params?.[paramName];
    if (!mongoose.isValidObjectId(value)) {
      return next(new AppError(`Invalid ${paramName} parameter.`, 400, 'VALIDATION_ERROR'));
    }
    return next();
  };
}

export function validateMatchIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const value = String(req.params?.[paramName] || '').trim();
    if (value !== 'demo' && !mongoose.isValidObjectId(value)) {
      return next(new AppError(`Invalid ${paramName} parameter.`, 400, 'VALIDATION_ERROR'));
    }
    return next();
  };
}

export function validateSinceQuery(req, _res, next) {
  const rawSince = req.query?.since;
  if (rawSince === undefined || rawSince === '') {
    req.validatedSince = 0;
    return next();
  }

  const str = String(rawSince).trim();
  if (!/^\d+$/.test(str)) {
    return next(
      new AppError('since query parameter must be a non-negative integer.', 400, 'VALIDATION_ERROR')
    );
  }

  req.validatedSince = Number(str);
  return next();
}

export function validatePredictionBody(req, _res, next) {
  const raw = req.body && typeof req.body === 'object' ? req.body : {};
  const innings = Number(raw.innings);
  const over = Number(raw.over);
  const bucket = typeof raw.bucket === 'string' ? raw.bucket.trim() : '';
  const details = [];

  if (innings !== 1 && innings !== 2) {
    details.push('innings must be 1 or 2.');
  }
  if (!Number.isInteger(over) || over < 1 || over > 50) {
    details.push('over must be an integer between 1 and 50.');
  }
  if (!ALLOWED_BUCKETS.includes(bucket)) {
    details.push(`bucket must be one of: ${ALLOWED_BUCKETS.join(', ')}.`);
  }

  if (details.length > 0) {
    return next(new AppError(details[0], 400, 'VALIDATION_ERROR', details));
  }

  req.validatedBody = { innings, over, bucket };
  return next();
}

const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function validateChatBody(req, _res, next) {
  const raw = req.body && typeof req.body === 'object' ? req.body : {};
  const rawText = typeof raw.text === 'string' ? raw.text : '';
  const text = rawText.trim();

  if (!text) {
    return next(new AppError('Chat message text is required.', 400, 'VALIDATION_ERROR'));
  }
  if (text.length > 300) {
    return next(
      new AppError('Chat message text must be 300 characters or fewer.', 400, 'VALIDATION_ERROR')
    );
  }
  if (CONTROL_CHAR_REGEX.test(text)) {
    return next(
      new AppError('Chat message contains invalid control characters.', 400, 'VALIDATION_ERROR')
    );
  }

  req.validatedBody = { text };
  return next();
}

export function validateAskBody(req, _res, next) {
  const raw = req.body && typeof req.body === 'object' ? req.body : {};
  const rawQuestion = typeof raw.question === 'string' ? raw.question : '';
  const question = rawQuestion.trim();

  if (!question) {
    return next(new AppError('Question is required.', 400, 'VALIDATION_ERROR'));
  }
  if (question.length > 300) {
    return next(
      new AppError('Question must be 300 characters or fewer.', 400, 'VALIDATION_ERROR')
    );
  }
  if (CONTROL_CHAR_REGEX.test(question)) {
    return next(
      new AppError('Question contains invalid control characters.', 400, 'VALIDATION_ERROR')
    );
  }

  req.validatedBody = { question };
  return next();
}

const VALID_EXTRAS_TYPES = ['none', 'wide', 'noball', 'bye', 'legbye'];

export function validateSimulateBody(req, _res, next) {
  const raw = req.body && typeof req.body === 'object' ? req.body : {};
  const hasCustomFields =
    raw.runsBat !== undefined ||
    raw.extrasType !== undefined ||
    raw.extras !== undefined ||
    raw.wicket !== undefined;

  if (!hasCustomFields) {
    req.validatedBody = null;
    return next();
  }

  const runsBat = raw.runsBat === undefined ? 0 : Number(raw.runsBat);
  const extrasType = raw.extrasType === undefined ? 'none' : String(raw.extrasType).trim();
  const extras =
    raw.extras === undefined ? (extrasType === 'none' ? 0 : 1) : Number(raw.extras);
  const wicket = Boolean(raw.wicket);
  const wicketKind = typeof raw.wicketKind === 'string' ? raw.wicketKind.trim() : 'caught';

  if (!Number.isInteger(runsBat) || runsBat < 0 || runsBat > 6) {
    return next(
      new AppError('runsBat must be an integer between 0 and 6.', 400, 'VALIDATION_ERROR')
    );
  }
  if (!VALID_EXTRAS_TYPES.includes(extrasType)) {
    return next(
      new AppError(
        `extrasType must be one of: ${VALID_EXTRAS_TYPES.join(', ')}.`,
        400,
        'VALIDATION_ERROR'
      )
    );
  }
  if (!Number.isInteger(extras) || extras < 0 || extras > 6) {
    return next(
      new AppError('extras must be an integer between 0 and 6.', 400, 'VALIDATION_ERROR')
    );
  }

  req.validatedBody = {
    runsBat,
    extrasType,
    extras,
    wicket,
    ...(wicket ? { wicketKind } : {}),
  };
  return next();
}
