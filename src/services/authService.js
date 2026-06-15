import { StateGenerator } from '../util/stateGenerator.js'

/**
 * Handles the verification of authentication.
 */
export class AuthService {
  #stateGenerator

  /**
   * Creates a new Auth Service instance.
   *
   * @param {StateGenerator} stateGenerator - The state generator instance.
   */
  constructor (stateGenerator) {
    this.#stateGenerator = stateGenerator
  }

  /**
   * Validates that a user has a valid session. TEMP.
   *
   * @param {object} req - The request object.
   * @param {object} res - The response object.
   * @param {Function} next - The next middleware.
   */
  authenticateUser (req, res, next) {
    if (!req.session.name) {
      const error = new Error('forbidden')
      error.status = 403
      throw error
    }

    next()
  }

  /**
   * Creates a request authorization link and returns a dto with the link and the generated state.
   *
   * @param {string} appID - The app ID.
   * @param {string} redirectUri - The redirect URI.
   * @param {string} reqScope - The request scope.
   * @returns {object} - The authorization dto.
   */
  getRequestAuthorizationCodeLink (appID, redirectUri, reqScope) {
    const state = this.#stateGenerator.generateState()

    return {
      link: 'https://gitlab.lnu.se/oauth/authorize?' +
            `client_id=${appID}&redirect_uri=${redirectUri}` +
            `&response_type=code&state=${state}&scope=${reqScope}`,
      state
    }
  }

  /**
   * Requests an access token from GitLab.
   *
   * @param {string} appID - The App ID.
   * @param {string} secret - The App Secret.
   * @param {string} retCode - The returned code.
   * @param {string} redirectUri - The redirect URI.
   * @throws {Error} - If an error occurred during request.
   * @returns {object} - An object containing the token and refresh token.
   */
  async requestAccessToken (appID, secret, retCode, redirectUri) {
    const params = new URLSearchParams({
      client_id: appID,
      client_secret: secret,
      code: retCode,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri
    })

    const result = await fetch('https://gitlab.lnu.se/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params
    })

    if (!result.ok) {
      const error = new Error(result.statusText)
      error.status = result.status
      throw error
    }

    return await result.json()
  }

  /**
   * Verifies the given state.
   *
   * @param {string} state - The state.
   * @returns {boolean} - If the state is valud.
   */
  verifyState (state) {
    return this.#stateGenerator.verifyState(state)
  }
}
