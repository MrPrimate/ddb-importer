import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cuff of Captions (The Griffon's Saddlebag: Book Two): sounds and speech you hear are transcribed
 * into illusory Common text only you see, giving +2 to Wisdom (Perception) checks that rely on
 * hearing, even while deafened. DDB adds the +2 to every Perception check; it is an AC5e opt-in
 * instead, or a disabled effect without AC5e.
 */
export default class CuffOfCaptions extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Cuff of Captions";
    const description = "+2 bonus to Wisdom (Perception) checks that rely on hearing, even if you're deafened.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`bonus=2; optin; skill.prc; name=${name}; description=Perception check that relies on hearing`, 20, "flags.automated-conditions-5e.check.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("2", 20, "system.skills.prc.roll.bonus")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
      },
    ];
  }

}
