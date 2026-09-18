const VALID_CATEGORIES = ['fest', 'hackathon', 'workshop', 'talk', 'performance', 'culture']

export function validateEvent(body, { isNew = true } = {}) {
  const errors = {}

  const title = (body.title ?? '').trim()
  if (!title) errors.title = 'Title is required.'
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters.'
  else if (title.length > 80) errors.title = 'Title must be 80 characters or fewer.'

  const summary = (body.summary ?? '').trim()
  if (!summary) errors.summary = 'Summary is required.'
  else if (summary.length > 160) errors.summary = 'Summary must be 160 characters or fewer.'

  if (!VALID_CATEGORIES.includes(body.category)) {
    errors.category = 'Please choose a valid category.'
  }

  if (!body.startsAt) {
    errors.startsAt = 'Start date and time are required.'
  } else if (isNew && new Date(body.startsAt) <= new Date()) {
    errors.startsAt = 'Start date must be in the future.'
  }

  if (!body.endsAt) {
    errors.endsAt = 'End date and time are required.'
  } else if (body.startsAt && new Date(body.endsAt) <= new Date(body.startsAt)) {
    errors.endsAt = 'End must be after start.'
  }

  if (!body.registrationClosesAt) {
    errors.registrationClosesAt = 'Registration closing date is required.'
  } else if (body.startsAt && new Date(body.registrationClosesAt) > new Date(body.startsAt)) {
    errors.registrationClosesAt = 'Registration must close at or before the event starts.'
  }

  const capacity = Number(body.capacity)
  if (!body.capacity && body.capacity !== 0) {
    errors.capacity = 'Capacity is required.'
  } else if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000) {
    errors.capacity = 'Capacity must be a whole number between 1 and 5000.'
  }

  const venueName = (body.venue?.name ?? '').trim()
  if (!venueName) errors['venue.name'] = 'Venue name is required.'

  return { valid: Object.keys(errors).length === 0, errors }
}

export function validateRegistration(body) {
  const errors = {}
  const name = (body.fullName ?? '').trim()
  if (!name) errors.fullName = 'Full name is required.'
  else if (name.length < 2 || name.length > 60) errors.fullName = 'Name must be 2–60 characters.'

  const email = (body.email ?? '').trim()
  if (!email) errors.email = 'Email is required.'
  else {
    const atIdx = email.indexOf('@')
    const lastDot = email.lastIndexOf('.')
    if (atIdx < 1 || lastDot <= atIdx + 1 || lastDot >= email.length - 1)
      errors.email = 'Enter a valid email address.'
  }

  const digits = (body.phone ?? '').replace(/[\s\-+]/g, '')
  if (!digits) errors.phone = 'Phone number is required.'
  else if (!/^\d+$/.test(digits) || digits.length < 10 || digits.length > 15)
    errors.phone = 'Enter a valid phone number (10–15 digits).'

  if (!(body.organization ?? '').trim()) errors.organization = 'Organization is required.'
  if (!(body.yearOrDesignation ?? '').trim()) errors.yearOrDesignation = 'Year or designation is required.'
  if (!body.termsAccepted) errors.termsAccepted = 'You must accept the terms to register.'

  return { valid: Object.keys(errors).length === 0, errors }
}

const VALID_TAGS = ['sessions', 'speakers', 'venue', 'food', 'organization', 'timing', 'crowd', 'value']

export function validateFeedback(body) {
  const errors = {}
  const rating = Number(body.rating)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    errors.rating = 'Rating must be a whole number from 1 to 5.'

  const nps = Number(body.npsScore)
  if (!Number.isInteger(nps) || nps < 0 || nps > 10)
    errors.npsScore = 'NPS score must be a whole number from 0 to 10.'

  const comment = (body.comment || '').trim()
  if (comment.length > 500) errors.comment = 'Comment must be 500 characters or fewer.'

  if (body.tags && !body.tags.every((t) => VALID_TAGS.includes(t)))
    errors.tags = 'One or more tags are invalid.'

  return { valid: Object.keys(errors).length === 0, errors }
}

export const VALID_FEEDBACK_TAGS = VALID_TAGS

export const STEP_FIELDS = {
  0: ['title', 'summary', 'category'],
  1: ['startsAt', 'endsAt', 'registrationClosesAt', 'capacity', 'venue.name'],
}
