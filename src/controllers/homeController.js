/**
 * @file Controller for the landing page.
 * @module src/routes/homeController
 * @author Simon Danielsson
 * @version 1.0.0
 */

import { GitlabService } from '../services/gitlabService.js'

/**
 * Controller for home.
 */
export class HomeController {
  #gitlabService

  /**
   * Constructs a HomeController.
   *
   * @param {GitlabService} gitlabService - The gitlab service instance.
   */
  constructor (gitlabService) {
    this.#gitlabService = gitlabService
  }

  /**
   * Middleware for verifying user.
   *
   * @param {object} req - The request object.
   * @param {object} res - The response object.
   * @param {Function} next - The next middleware function.
   */
  authroize (req, res, next) {
    if (!req.session.user) {
      const error = new Error('Forbidden')
      error.status = 403
      next(error)
      return
    }

    next()
  }

  /**
   * Renders the home view.
   *
   * @param {object} req - The request object.
   * @param {object} res - The response object.
   * @param {Function} next - The next middleware function.
   */
  index (req, res, next) {
    if (req.session.user) {
      res.locals.user = req.session.user
    }
    res.render('home/index')
  }

  /**
   * Renders the profile view.
   *
   * @param {object} req - The request object.
   * @param {object} res - The response object.
   * @param {Function} next - The next middleware function.
   */
  profile (req, res, next) {
    res.locals.user = req.session.user
    res.render('home/profile')
  }

  /**
   * Renders the activities view.
   *
   * @param {object} req - The request object.
   * @param {object} res - The response object.
   * @param {Function} next - The next middleware function.
   */
  async activities (req, res, next) {
    let page = parseInt(req.query.page)
    if (Number.isNaN(page)) {
      page = 1
    }

    const result = await this.#gitlabService.getUserActivities(req.session.token, page)
    let activities = []

    if (result.error) {
      req.session.flash = { type: 'danger', text: 'There was an error loading activities.' }
    } else {
      activities = result.activities
    }

    res.render('home/activities', { activities, page, tPages: result.tPages })
  }

  /**
   * Renders the group pojects view.
   *
   * @param {object} req - The request object.
   * @param {object} res - The response object.
   * @param {Function} next - The next middleware function.
   */
  async groupProjects (req, res, next) {
    // This is just to determine whether the back button should be active and what it should point to.
    const cursor = req.query.cursor ? (req.query.cursor.trim() === '' ? null : req.query.cursor) : null

    const result = await this.#gitlabService.getGroups(req.session.token, cursor)

    // One way to handle navigation would be too utilize some sort of LIFO stack, but this would require state handling and that's too much for this.
    // For now simply navigate to first page on back.
    res.render('home/group_projects', { groups: result.groups, cursor, nextCursor: result.nextCursor })
  }
}
