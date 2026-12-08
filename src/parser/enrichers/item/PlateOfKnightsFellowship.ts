import SRDSummonItem from "./SRDSummonItem";

/**
 * Plate of Knight's Fellowship (The Book of Many Things): a bonus action for the armor's use per dawn
 * summons a warrior spirit using the knight stat block within 30 feet for a minute (until it drops to
 * 0 hit points); it acts after you and obeys you. The summon is the SRD summon table's entry; this
 * enricher is kept so the name resolves here rather than through the table's generic hint.
 */
export default class PlateOfKnightsFellowship extends SRDSummonItem {}
