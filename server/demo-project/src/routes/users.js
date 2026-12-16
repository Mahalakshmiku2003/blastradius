import { findUserById } from '../services/userService.js';

export function registerUserRoutes(app) {
  app.get('/users/:id', (req, res) => {
    const user = findUserById(req.params.id);
    res.json(user);
  });
}
