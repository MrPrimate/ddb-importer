import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Musical Mixer (Obojima: Tales from the Tall Grass): uncorked, it plays ethereal music for 1 hour as it
 * evaporates. Uncorking it is the whole use, so it takes no target (the parse targeted a touched
 * creature).
 */
export default class MusicalMixer extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Uncork",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "1", units: "hour", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
