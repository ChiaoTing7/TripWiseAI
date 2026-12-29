import * as authService from '../services/auth.service.js'

export async function register(request, response) {
  const user = await authService.register(request.body || {})
  response.status(201).json({ data: { user } })
}

export async function login(request, response) {
  const result = await authService.login(request.body || {})
  response.status(200).json({ data: result })
}

export async function logout(request, response) {
  await authService.logout(request.user)
  response.status(204).end()
}
