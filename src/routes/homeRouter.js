/**
 * @file Router for home.
 * @module src/routes/homeRouter
 * @author Simon Danielsson
 * @version 1.0.0
 */

import express from 'express'
import { HomeController } from '../controllers/homeController.js'

export const homeRouter = express.Router()

/**
 * Resolves the authentication controller from the service provider.
 *
 * @param {object} req - The request object.
 * @returns {HomeController} - An instance of the auth controller.
 */
const resolveHomeController = (req) => req.app.get('serviceProvider').getInstance('HomeController')

homeRouter.get('/', (req, res, next) => resolveHomeController(req).index(req, res, next))
homeRouter.get('/profile', (req, res, next) => resolveHomeController(req).authroize(req, res, next),
  (req, res, next) => resolveHomeController(req).profile(req, res, next))
homeRouter.get('/activities', (req, res, next) => resolveHomeController(req).authroize(req, res, next),
  (req, res, next) => resolveHomeController(req).activities(req, res, next))
homeRouter.get('/group-projects', (req, res, next) => resolveHomeController(req).authroize(req, res, next),
  (req, res, next) => resolveHomeController(req).groupProjects(req, res, next))
