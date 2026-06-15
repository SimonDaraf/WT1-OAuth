/**
 * @file Router for the application.
 * @module src/routes/router
 * @author Simon Danielsson
 * @version 1.0.0
 */

import express from 'express'
import http from 'node:http'

import { homeRouter } from './homeRouter.js'
import { authRouter } from './authRouter.js'

export const router = express.Router()

// Routes
router.use('/', homeRouter)
router.use('/auth', authRouter)

// Catch 404
router.use('*', (req, res, next) => {
  const statusCode = 404
  const error = new Error(http.STATUS_CODES[statusCode])
  error.status = statusCode
  next(error)
})
