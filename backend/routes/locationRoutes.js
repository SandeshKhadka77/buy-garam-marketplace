import express from 'express';
import {
  getProvinceList,
  getDistrictList,
  getMunicipalityList,
} from '../controllers/locationController.js';

const router = express.Router();

router.get('/provinces', getProvinceList);
router.get('/districts/:provinceId', getDistrictList);
router.get('/municipalities/:districtId', getMunicipalityList);

export default router;

