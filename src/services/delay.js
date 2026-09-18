let _failureRate = 0

export function sleep() {
  return new Promise((resolve) =>
    setTimeout(resolve, 250 + Math.random() * 150),
  )
}

export function shouldFail() {
  return _failureRate > 0 && Math.random() < _failureRate
}

export function setFailureRate(rate) {
  _failureRate = Math.max(0, Math.min(1, rate))
}
