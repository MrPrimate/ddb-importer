import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Antilife Shell: the barrier moves with the caster, so its 10 foot area is an emanation on the
 * caster's token. DDB sends the 2014 printing as a sphere, which dnd5e places as a fixed circle.
 */
export default class AntilifeShell extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          target: {
            template: {
              type: "radius",
            },
          },
        },
      },
    };
  }

}
