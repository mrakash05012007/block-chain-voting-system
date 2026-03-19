const { log } = require('./logger');

/**
 * Haversine formula to calculate distance between two geo-coordinates.
 * @param {{ lat: number, lng: number }} coord1
 * @param {{ lat: number, lng: number }} coord2
 * @returns {number} Distance in kilometers
 */
function haversineDistance(coord1, coord2) {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(coord2.lat - coord1.lat);
    const dLng = toRad(coord2.lng - coord1.lng);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(coord1.lat)) *
        Math.cos(toRad(coord2.lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return parseFloat((R * c).toFixed(3));
}

function toRad(deg) {
    return (deg * Math.PI) / 180;
}

/**
 * Find the nearest booths to a voter's location.
 * @param {{ lat: number, lng: number }} voterLocation
 * @param {Array} booths - array of booth documents
 * @param {number} limit - max number of booths to return
 * @returns {Array} sorted booths with distance property
 */
function findNearestBooths(voterLocation, booths, limit = 5) {
    const withDistance = booths.map(booth => ({
        booth,
        distance: haversineDistance(voterLocation, booth.location)
    }));

    withDistance.sort((a, b) => a.distance - b.distance);

    const result = withDistance.slice(0, limit);
    log('GIS', `Found ${result.length} nearest booths (closest: ${result[0]?.distance || 0} km)`);
    return result;
}

/**
 * Generate a Google Maps directions URL.
 * @param {{ lat: number, lng: number }} from
 * @param {{ lat: number, lng: number }} to
 * @returns {string} Google Maps URL
 */
function getRouteUrl(from, to) {
    return `https://www.google.com/maps/dir/${from.lat},${from.lng}/${to.lat},${to.lng}`;
}

/**
 * Calculate accessibility score for a booth given voter needs.
 * Higher score = better match for accessible voters.
 * @param {object} booth
 * @param {object} voter
 * @returns {number} score 0-100
 */
function accessibilityScore(booth, voter) {
    let score = 50; // base score

    if (voter.isDisabled || voter.isElderly) {
        if (booth.isAccessible) score += 20;
        if (booth.facilities?.ramp) score += 10;
        if (booth.facilities?.wheelchairAccess) score += 10;
        if (booth.facilities?.shade) score += 5;
        if (booth.facilities?.drinkingWater) score += 5;
    }

    return Math.min(score, 100);
}

module.exports = {
    haversineDistance,
    findNearestBooths,
    getRouteUrl,
    accessibilityScore
};
