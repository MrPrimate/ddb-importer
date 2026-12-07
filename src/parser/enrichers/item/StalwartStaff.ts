import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Stalwart Staff (The Griffon's Saddlebag: Book Two), a magic quarterstaff (DDB's): used as a walking
 * stick while traveling on foot, it gives Advantage on the first Constitution save to endure a forced
 * march (an AC5e opt-in on Constitution saves, a disabled fallback without it).
 */
export default class StalwartStaff extends DDBEnricherData {

  static NAME = "Stalwart Staff: Forced March";

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "While you use the staff as a walking stick traveling on foot, you have Advantage on the first Constitution saving throw you make to endure a forced march.";
    return [
      {
        name: StalwartStaff.NAME,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; ability.con; name=${StalwartStaff.NAME}; description=The first save to endure a forced march, using the staff as a walking stick`, 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: StalwartStaff.NAME,
        ac5eNever: true,
        changes: [helper.abilitySaveRollModeChange("con", helper.ADVANTAGE)],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for that save.` },
      },
    ];
  }

}
