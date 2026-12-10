import OngoingDamage from "../Generic/OngoingDamage";

/**
 * The grapple save carries no damage of its own: the necrotic damage is taken by the grappled
 * target at the start of each of its turns, so it moves to a turn-start activity.
 */
export default class LifeLeech extends OngoingDamage {}
