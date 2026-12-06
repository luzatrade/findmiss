const { nullAnnouncementPricingInData } = require('./announcementPublicView');

const ADVERTISER_EDITABLE_FIELDS = new Set([
  'title',
  'description',
  'stage_name',
  'category_id',
  'city_id',
  'age',
  'height',
  'weight',
  'hair_color',
  'hair_length',
  'eye_color',
  'ethnicity',
  'cup_size',
  'language',
  'nationality',
  'smoker',
  'is_available_now',
  'available_overnight',
  'working_hours_start',
  'working_hours_end',
  'available_for',
  'services',
  'phone_visible',
]);

const FORBIDDEN_SELF_UPDATE_KEYS = new Set([
  'is_vip',
  'premium_level',
  'plan_type',
  'boost_active',
  'is_verified',
  'price_30min',
  'price_1hour',
  'price_2hour',
  'price_night',
  'price_videochat',
  'status',
  'user_id',
  'id',
]);

function pickAdvertiserAnnouncementUpdate(body) {
  const nullified = nullAnnouncementPricingInData(body && typeof body === 'object' ? { ...body } : {});
  const updateData = {};

  for (const key of Object.keys(nullified)) {
    if (FORBIDDEN_SELF_UPDATE_KEYS.has(key)) continue;
    if (!ADVERTISER_EDITABLE_FIELDS.has(key)) continue;
    updateData[key] = nullified[key];
  }

  if (updateData.age !== undefined && updateData.age !== null && updateData.age !== '') {
    updateData.age = parseInt(updateData.age, 10);
    if (Number.isNaN(updateData.age)) updateData.age = null;
  }
  if (updateData.height !== undefined && updateData.height !== null && updateData.height !== '') {
    updateData.height = parseInt(updateData.height, 10);
    if (Number.isNaN(updateData.height)) updateData.height = null;
  }
  if (updateData.weight !== undefined && updateData.weight !== null && updateData.weight !== '') {
    updateData.weight = parseInt(updateData.weight, 10);
    if (Number.isNaN(updateData.weight)) updateData.weight = null;
  }

  return updateData;
}

module.exports = {
  ADVERTISER_EDITABLE_FIELDS,
  pickAdvertiserAnnouncementUpdate,
};