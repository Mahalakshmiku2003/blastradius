import { createOrder } from '../services/orderService.js';
import { findUserById } from '../services/userService.js';

export function registerOrderRoutes(app) {
  app.post('/orders', (req, res) => {
    const user = findUserById(req.body.userId);
    const order = createOrder(user.id, req.body.amount);
    res.status(201).json(order);
  });
}
