/**
 * @file The starting point of the application.
 * @module src/server
 * @author Simon Danielsson
 * @version 1.0.0
 */

import express from 'express'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import logger from 'morgan'
import helmet from 'helmet'
import expressLayouts from 'express-ejs-layouts'
import session from 'express-session'
import { serviceProvider } from './config/serviceBuilder.js'
import { router } from './routes/router.js'
import { sessionOptions } from './config/sessionOptions.js'

try {
  console.log('Starting...')

  console.log('Creating application...')
  const app = express()
  const directoryFullName = dirname(fileURLToPath(import.meta.url))
  const baseURL = process.env.BASE_URL || '/'

  app.use(logger('dev'))
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https://secure.gravatar.com', 'https://gitlab.lnu.se']
      }
    }
  }))

  console.log('Setup view engine...')
  app.set('view engine', 'ejs')
  app.set('views', join(directoryFullName, 'views'))
  app.set('layout', join(directoryFullName, 'views', 'layouts', 'default'))
  app.set('layout extractScripts', true)
  app.set('layout extractStyles', true)
  app.use(expressLayouts)

  app.use(express.urlencoded({ extended: false }))
  app.use(express.json())
  app.use(express.static(join(directoryFullName, '..', '/public')))

  app.use(session(sessionOptions))

  app.set('serviceProvider', serviceProvider)

  console.log('Setup middleware...')
  app.use((req, res, next) => {
    if (req.session.flash) {
      res.locals.flash = req.session.flash
      delete req.session.flash
    }

    if (req.session.user) {
      res.locals.user = req.session.user
    }

    res.locals.baseURL = baseURL
    next()
  })

  console.log('Register routes...')
  app.use('/', router)

  app.use((error, req, res, next) => {
    console.error(error)

    // Handle 404
    if (error.status === 404) {
      // Display a custom 404 page.
      res
        .status(404)
        .sendFile(join(directoryFullName, 'views', 'errors', '404.html'))
      return
    }

    // Handle 403
    if (error.status === 403) {
      // Display a custom 403 page.
      res
        .status(403)
        .sendFile(join(directoryFullName, 'views', 'errors', '403.html'))
      return
    }

    // Handle 500 server error (Used for all errors in production)
    if (process.env.NODE_ENV === 'production') {
      // Display a custom 500 page.
      res
        .status(500)
        .sendFile(join(directoryFullName, 'views', 'errors', '500.html'))
      return
    }

    // DEV ONLY
    res
      .status(error.status || 500)
      .render(error)
  })

  // Start the HTTP server listening for connections.
  const server = app.listen(process.env.PORT, () => {
    console.log(`Server running at http://localhost:${server.address().port}`)
    console.log('Press Ctrl-C to terminate...')
  })
} catch (error) {
  console.error(error)
  process.exitCode = 1
}
