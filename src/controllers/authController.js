/**
 * @file Controller for handling authentication.
 * @module src/routes/authController
 * @author Simon Danielsson
 * @version 1.0.0
 */

import { AuthService } from '../services/authService.js'
import { GitlabService } from '../services/gitlabService.js'

/**
 * Controller for authentication.
 */
export class AuthController {
  #authService
  #gitlabService

  /**
   * Creates a new Auth Controller instance.
   *
   * @param {AuthService} authService - The Auth Service instance.
   * @param {GitlabService} gitlabService - The gitlab service.
   */
  constructor (authService, gitlabService) {
    this.#authService = authService
    this.#gitlabService = gitlabService
  }

  /**
   * Authroizes through gitlab.
   *
   * @param {object} req - Express request object.
   * @param {object} res - Express response object.
   * @param {Function} next - Express next middleware function.
   */
  authorize (req, res, next) {
    try {
      const auth = this.#authService.getRequestAuthorizationCodeLink(process.env.GITLAB_APPLICATION_ID, process.env.GITLAB_REDIRECT_URI, process.env.GITLAB_REQUESTED_SCOPE)
      console.log('redirect to auth')
      res.redirect(auth.link)
    } catch (error) {
      req.session.flash = { type: 'danger', text: error.message }
      res.redirect(process.env.BASE_URL || '/')
    }
  }

  /**
   * Handles callback from GitLab.
   *
   * @param {object} req - Express request object.
   * @param {object} res - Express response object.
   * @param {Function} next - Express next middleware function.
   */
  async callback (req, res, next) {
    // Verify state
    console.log('verifying state')
    if (!this.#authService.verifyState(req.query.state)) {
      const error = new Error('Invalid state')
      error.status = 403
      next(error)
      return
    }

    console.log('state verified')

    const code = req.query.code
    const response = await this.#authService.requestAccessToken(process.env.GITLAB_APPLICATION_ID, process.env.GITLAB_OAUTH_SECRET, code, process.env.GITLAB_REDIRECT_URI)

    const userInfo = await this.#gitlabService.getUserInformation(response.access_token)

    req.session.regenerate(() => {
      req.session.user = userInfo
      req.session.token = response.access_token

      req.session.save(() => {
        req.session.flash = { type: 'success', text: `Welcome ${userInfo.name}` }
        res.redirect(`${process.env.BASE_URL}/profile`)
      })
    })
  }

  /**
   * Deletes the current session and redirects to home.
   *
   * @param {object} req - Express request object.
   * @param {object} res - Express response object.
   * @param {Function} next - Express next middleware function.
   */
  async logout (req, res, next) {
    try {
      delete req.session.name

      req.session.save(function (error) {
        if (error) {
          throw new Error(error.message)
        }
        req.session.regenerate(function (error) {
          if (error) {
            throw new Error(error.message)
          }

          req.session.flash = { type: 'success', text: 'Logout successful.' }
          res.redirect(process.env.BASE_URL)
        })
      })
    } catch (error) {
      req.session.flash = { type: 'danger', text: error.message }
      next(error)
    }
  }
}
