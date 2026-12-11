import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, activityTarget, durationPatch, targetPatch } from "../data/ActivityShapes";

/**
 * The cast offers one effect per toast, and the chosen one is applied to each participant. DDB's
 * only effect was an 8-hour Frightened on the participants, which is what the Nightmares toast
 * does to others for 1 minute; that save is a slot-free activity. Playfulness's ten rounds of
 * flight are a slot-free utility giving a fly speed equal to the walking speed. Friendship makes
 * the participants fey; the hag coven, beast speech and the sleep protection are text, and the
 * Advantage on saves against being charmed is an AC5e flag on saves whose effect would charm.
 */
export default class FaerieToast extends DDBEnricherData {

  static TOASTS: { name: string; description: string }[] = [
    {
      name: "Commiseration",
      description: "Spellcasting participants can form or join a hag coven, sharing spell slots, and spells known by one member are known by all and can be cast using any of the shared slots.",
    },
    {
      name: "Friendship",
      description: "You are fey in place of your original type, and your status increases by 2d6 while in the Shadow Realm or the Bright Lands.",
    },
    {
      name: "Husbandry",
      description: "You can communicate with beasts as though you shared a language.",
    },
    {
      name: "Nightmares",
      description: "The first time a creature comes within 30 feet of you, it must succeed on a Wisdom saving throw or be frightened of all the participants for 1 minute.",
    },
    {
      name: "Playfulness",
      description: "You grow gossamer wings, and for 10 rounds within the duration you have a fly speed equal to your walking speed. If you are not standing on a horizontal surface at the end of your turn, you fall.",
    },
    {
      name: "Restfulness",
      description: "Advantage on saving throws against being charmed, and you can't be put to sleep by a spell or other magical effect.",
    },
  ];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: activityTarget({
          type: "creature",
          count: "6",
          special: "You and up to five other creatures within 10 feet",
          prompt: true,
        }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Nightmares Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: false,
          generateConsumption: false,
          noSpellslot: true,
          generateDuration: true,
          durationOverride: durationPatch({ units: "minute", value: "1", concentration: false }),
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "Nightmares: the first time a creature comes within 30 feet of a participant",
          }),
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateTarget: true,
          targetOverride: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
      {
        init: { name: "Gossamer Wings", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateConsumption: false,
          noSpellslot: true,
          generateDuration: true,
          durationOverride: durationPatch({ units: "round", value: "10", concentration: false }),
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "Playfulness: for 10 rounds within the duration",
          }),
          generateTarget: true,
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "A participant",
            override: true,
          }),
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const toasts: IDDBEffectHint[] = FaerieToast.TOASTS.map((toast) => {
      const hint: IDDBEffectHint = {
        name: `Faerie Toast: ${toast.name}`,
        activityMatch: "Cast",
        options: { durationSeconds: 28800, description: toast.description },
      };
      if (toast.name === "Friendship") {
        hint.changes = [DDBEnricherData.ChangeHelper.overrideChange("fey", 20, "system.details.type.value")];
      } else if (toast.name === "Restfulness") {
        hint.ac5eChanges = [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "riderStatuses.charmed",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ];
      }
      return hint;
    });
    return [
      ...toasts,
      {
        name: "Faerie Toast: Frightened",
        activityMatch: "Nightmares Save",
        statuses: ["Frightened"],
        options: {
          durationSeconds: 60,
          description: "Frightened of all the participants of the toast.",
        },
      },
      {
        name: "Faerie Toast: Gossamer Wings",
        activityMatch: "Gossamer Wings",
        options: {
          durationSeconds: 60,
          description: "A fly speed equal to your walking speed. If you are not standing on a horizontal surface at the end of your turn, you fall.",
        },
        // the participant's walking speed: DAE's legacy application mode would fill @ from the caster
        data: { flags: { dae: { applicationMode: "dnd5e" } } },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.fly"),
        ],
      },
    ];
  }

}
