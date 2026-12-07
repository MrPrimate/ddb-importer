import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Claws of the Crab King (Obojima: Tales from the Tall Grass): for 1 minute your hands are crab claws:
 * Unarmed Strikes with them deal double damage to objects and structures (by hand), grapple checks
 * made with them have Advantage, and they can't wield weapons or shields or do anything needing
 * manual precision. The Advantage is an AC5e opt-in on Athletics, as grappling is the only check it
 * covers; the effect describes the rest.
 */
export default class ClawsOfTheCrabKing extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Claws of the Crab King",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("optin; skill.ath; name=Claws of the Crab King; description=A grapple check made with the claws", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "For 1 minute your hands are crab claws: Unarmed Strikes with them deal double damage to objects and structures, and you make grapple checks with them with Advantage. The claws can't wield weapons or shields or do anything that requires manual precision, such as using tools or magic items or performing the Somatic components of a spell.",
        },
      },
    ];
  }

}
