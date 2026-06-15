import crypto from 'node:crypto'

/**
 * Utility methods for state generation.
 */
export class StateGenerator {
  #RANGE = 64

  /**
   * Generates a new state.
   *
   * @returns {string} - The generated state.
   */
  generateState () {
    const buffer = crypto.webcrypto.getRandomValues(new Uint8Array(this.#RANGE))
    let random = 'st-'
    buffer.forEach((x) => { random += x })

    // Create signature.
    const hmac = crypto.createHmac('sha256', process.env.STATE_KEY.replace(/\\n/g, '\n'))
    hmac.update(random)
    const signature = hmac.digest('base64url')
    return `${random}.${signature}`
  }

  /**
   * Verifies the given state.
   *
   * @param {string} state - The state.
   * @returns {boolean} - If the state is valid.
   */
  verifyState (state) {
    const [random, signature] = state.split('.')

    const hmac = crypto.createHmac('sha256', process.env.STATE_KEY.replace(/\\n/g, '\n'))
    hmac.update(random)
    const expectedSignature = hmac.digest('base64url')

    return signature === expectedSignature
  }
}
