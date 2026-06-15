import { AuthController } from '../controllers/authController.js'
import { HomeController } from '../controllers/homeController.js'
import { AuthService } from '../services/authService.js'
import { GitlabService } from '../services/gitlabService.js'
import { StateGenerator } from '../util/stateGenerator.js'
import { ServiceProvider } from './serviceProvider.js'

const provider = new ServiceProvider()

// Register services here.
provider.registerSingleton('StateGenerator', StateGenerator)
provider.registerSingleton('AuthService', AuthService, ['StateGenerator'])
provider.registerSingleton('GitlabService', GitlabService)
provider.registerSingleton('AuthController', AuthController, ['AuthService', 'GitlabService'])
provider.registerSingleton('HomeController', HomeController, ['GitlabService'])

export const serviceProvider = Object.freeze(provider)
