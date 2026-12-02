import { Router } from 'express';
import * as c from './quiz.controller.js';

// /api доор залгагдана
export const quizRoutes = Router();

quizRoutes.get('/quizzes', c.list);
quizRoutes.post('/quizzes', c.create);
quizRoutes.get('/quizzes/source/:answerId', c.source);   // '/quizzes/:id'-ээс өмнө
quizRoutes.get('/quizzes/practice', c.practice);       // '/quizzes/:id'-ээс өмнө
quizRoutes.get('/quizzes/:id', c.get);
quizRoutes.delete('/quizzes/:id', c.remove);
quizRoutes.post('/quizzes/:id/attempts', c.attempt);
quizRoutes.put('/quizzes/:id/rating', c.rate);
quizRoutes.get('/me/progress', c.progress);
quizRoutes.get('/subjects/:id/hard-quizzes', c.hard);
