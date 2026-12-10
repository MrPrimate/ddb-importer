import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Azdarchid Beak Greatsword (Dr Dhrolin's Dictionary of Dinosaurs): an Opportunity Attack made with
 * it has a reach of 10 feet (a copy of the attack, as a Reaction), and its attacks against creatures
 * from the Elemental Plane of Air have Advantage: an AC5e opt-in on this sword's attacks (the plane
 * is not in roll data), and without AC5e a disabled effect to enable for such a target.
 */
export default class AzdarchidBeakGreatsword extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [{
      duplicate: true,
      overrides: {
        id: itemActivityId("Opportunity Attack"),
        name: "Opportunity Attack",
        activationType: "reaction",
        activationCondition: "An Opportunity Attack with this weapon: your reach is 10 feet for the attack",
        overrideActivation: true,
        data: { range: feetRange("10") } as Partial<I5eActivity>,
      },
    }];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Azdarchid Beak: Bane of the Air";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange(`optin; name=Azdarchid Beak Greatsword; description=An attack with this sword against a creature from the Elemental Plane of Air; ${helper.ac5eSelfItemCondition()}`, 20, "flags.automated-conditions-5e.attack.advantage")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Attacks with this sword against creatures from the Elemental Plane of Air have Advantage." },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.advantageAttackChange("mwak")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Attacks with this sword against creatures from the Elemental Plane of Air have Advantage. Enable this effect while attacking such a creature with the sword (it covers every melee weapon attack).",
        },
      },
    ];
  }

}
