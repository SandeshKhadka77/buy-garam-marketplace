import asyncHandler from 'express-async-handler';
import { NEPAL_LOCATION_DATA } from '../config/nepalLocationData.js';

export const getProvinceList = asyncHandler(async (_req, res) => {
  const provinces = NEPAL_LOCATION_DATA.map((p) => ({
    id: p.id,
    province_name: p.province_name,
  }));

  res.json({ data: provinces });
});

export const getDistrictList = asyncHandler(async (req, res) => {
  const provinceId = Number(req.params.provinceId);
  const province = NEPAL_LOCATION_DATA.find((p) => p.id === provinceId);

  if (!province) {
    res.status(404);
    throw new Error('Province not found');
  }

  const districts = province.districts.map((d) => ({
    id: d.id,
    district_name: d.district_name,
  }));

  res.json({ data: districts });
});

export const getMunicipalityList = asyncHandler(async (req, res) => {
  const districtId = Number(req.params.districtId);

  let district = null;
  for (const province of NEPAL_LOCATION_DATA) {
    district = province.districts.find((d) => d.id === districtId);
    if (district) break;
  }

  if (!district) {
    res.status(404);
    throw new Error('District not found');
  }

  const municipalities = district.municipalities.map((m) => ({
    id: m.id,
    municipality_name: m.municipality_name,
  }));

  res.json({ data: municipalities });
});

