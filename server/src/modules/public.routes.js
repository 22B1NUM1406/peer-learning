import { Router } from 'express';
import * as search from './search/search.controller.js';
import * as qa from './qa/qa.controller.js';
import * as subjects from './subjects/subjects.controller.js';

// Нэвтрэлгүйгээр унших боломжтой замууд (хойшлуулсан бүртгэл, lazy registration).
// Найзынхаа илгээсэн холбоосоор орж ирсэн оюутан асуулт, хариултыг шууд уншина; асуух, хариулах,
// үнэлэх зэрэг үйлдэлд л нэвтэрнэ. Зөвхөн GET; нэр, профайл, мессеж, материал, сорил нэвтрэлт шаардсан хэвээр.
// Нэвтэрсэн хэрэглэгч ч эдгээр замаар орно (req.user байна) тул хариу нь өмнөхтэй ижил.

// '/questions/similar', '/subjects/mine' гэх мэт тоон биш замыг нэвтрэлт шаардах модульд үлдээнэ
const numeric = (handler) => (req, res, next) => (/^\d+$/.test(req.params.id) ? handler(req, res, next) : next());

export const publicRoutes = Router();
publicRoutes.get('/questions', search.list);
publicRoutes.get('/questions/:id', numeric(qa.getQuestion));
publicRoutes.get('/questions/:id/related', numeric(qa.related));
publicRoutes.get('/subjects', subjects.list);
publicRoutes.get('/subjects/:id', numeric(subjects.get));
publicRoutes.get('/subjects/:id/topics', numeric(subjects.listTopics));
publicRoutes.get('/schools', subjects.listSchools);
