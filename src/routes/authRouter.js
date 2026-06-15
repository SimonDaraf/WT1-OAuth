/**
 * @file Router for authentication.
 * @module src/routes/authRouter
 * @author Simon Danielsson
 * @version 1.0.0
 */

import express from 'express'
import { AuthController } from '../controllers/authController.js'

export const authRouter = express.Router()

/**
 * Resolves the authentication controller from the service provider.
 *
 * @param {object} req - The request object.
 * @returns {AuthController} - An instance of the auth controller.
 */
const resolveAuthController = (req) => req.app.get('serviceProvider').getInstance('AuthController')

authRouter.get('/', (req, res, next) => resolveAuthController(req).authorize(req, res, next))
authRouter.get('/callback', (req, res, next) => resolveAuthController(req).callback(req, res, next))
authRouter.get('/logout', (req, res, next) => resolveAuthController(req).logout(req, res, next))
