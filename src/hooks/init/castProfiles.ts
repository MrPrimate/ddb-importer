/**
 * An item limited to some options of a spell (the Masquerader's Brooch casts Alter Self for Change
 * Appearance only) flags its cast activity with the option names it offers
 * (`flags.ddbimporter.castProfiles`). dnd5e copies the whole spell for the cast, so as that cached
 * copy is created the other options are taken out of it. The copy stays cached, so this runs once
 * per cast; a copy cached before the item was flagged keeps every option until it is deleted.
 */
export function limitCastProfiles() {
  Hooks.on<"preCreateItem">("preCreateItem", (document) => {
    limitCachedSpellProfiles(document);
  });
}

interface ICachedProfile {
  _id?: string;
  riders?: { activity?: string[]; effect?: string[] };
}

interface ICachedActivity {
  type?: string;
  name?: string;
  effects?: ICachedProfile[];
}

/** The slice of a cached spell the hook reads and changes. */
interface ICachedSpell {
  parent?: { items?: { get(id: string): { system?: { activities?: { get(id: string): unknown } } } | undefined } } | null;
  _source?: {
    flags?: { dnd5e?: { cachedFor?: string; riders?: { activity?: string[]; effect?: string[] } } };
    effects?: { _id?: string; name?: string; system?: { rider?: { activities?: string[]; effects?: string[] } } }[];
    system?: { activities?: Record<string, ICachedActivity> };
  };
  updateSource(changes: Record<string, unknown>): unknown;
}

/**
 * Takes the options a cast activity does not name out of its cached spell. A spell enchanting with
 * one profile per option (the importer's) keeps the named profiles, and loses the other profiles
 * with the rider activities and effects only they used. A spell with one activity per option (the
 * 2024 SRD layout) keeps the named activities and loses the rest, so an option's companion activities
 * (Natural Weapons' attacks) need naming too. One activity applying an effect per option (the 2014
 * SRD layout) keeps the named effects.
 * A list matching no option leaves the spell whole rather than with nothing to use. Riders are
 * followed one level (a dropped rider enchant's own riders are not), and in a spell mixing both
 * layouts an enchant activity with no named profile stays whole.
 */
export function limitCachedSpellProfiles(document: unknown): void {
  const spell = document as ICachedSpell;
  const cachedFor = spell._source?.flags?.dnd5e?.cachedFor;
  const match = cachedFor?.match(/^\.Item\.([^.]+)\.Activity\.([^.]+)$/);
  if (!match) return;
  const cast = spell.parent?.items?.get(match[1])?.system?.activities?.get(match[2]);
  const profiles = (cast as Partial<I5eActivityBase> | undefined)?.flags?.ddbimporter?.castProfiles;
  if (!profiles?.length) return;

  const wanted = new Set(profiles.map((name) => name.toLowerCase()));
  const isWanted = (name?: string) => wanted.has((name ?? "").toLowerCase());
  const effects = spell._source?.effects ?? [];
  const effectNames = new Map(effects.map((effect) => [effect._id ?? "", effect.name]));
  const activities = Object.entries(spell._source?.system?.activities ?? {});
  const optionActivities = activities.some(([, activity]) => activity.type !== "enchant" && isWanted(activity.name));
  // dnd5e takes riders from the activity's profile and from the enchantment effect's own rider data
  const effectRiders = new Map(effects.map((effect) => [effect._id ?? "", effect.system?.rider]));
  const riderActivities = (profile: ICachedProfile) => [
    ...(profile.riders?.activity ?? []),
    ...(effectRiders.get(profile._id ?? "")?.activities ?? []),
  ];
  const riderEffects = (profile: ICachedProfile) => [
    ...(profile.riders?.effect ?? []),
    ...(effectRiders.get(profile._id ?? "")?.effects ?? []).map((rider) => rider.replace(/^\.ActiveEffect\./, "")),
  ];

  const changes: Record<string, unknown> = {};
  const dropActivities = new Set<string>();
  const kept = new Map<string, ICachedProfile[]>();
  for (const [id, activity] of activities) {
    if (activity.type === "enchant") {
      const all = activity.effects ?? [];
      const named = all.filter((profile) => isWanted(effectNames.get(profile._id ?? "")));
      kept.set(id, named.length > 0 ? named : all);
      if (named.length === 0 || named.length === all.length) continue;
      changes[`system.activities.${id}.effects`] = named;
      all.filter((profile) => !named.includes(profile))
        .forEach((profile) => riderActivities(profile).forEach((rider) => dropActivities.add(rider)));
    } else {
      // an activity named for an option stays whole; one applying an effect per option (the 2014 SRD
      // Alter Self's "Cast") keeps the named effects; with an activity per option (the 2024 SRD
      // layout), one that is neither goes
      if (isWanted(activity.name)) continue;
      const all = activity.effects ?? [];
      const named = all.filter((effect) => isWanted(effectNames.get(effect._id ?? "")));
      if (named.length === 0) {
        if (optionActivities) dropActivities.add(id);
        continue;
      }
      if (named.length === all.length) continue;
      kept.set(id, named);
      changes[`system.activities.${id}.effects`] = named;
    }
  }
  // a rider activity a kept profile still uses stays
  for (const [id, profiles] of kept) {
    if (dropActivities.has(id)) continue;
    profiles.forEach((profile) => riderActivities(profile).forEach((rider) => dropActivities.delete(rider)));
  }

  // an effect stays while a remaining activity uses it: an activity's applied effect, or a kept
  // profile with its rider effects
  const usedEffects = new Set<string>();
  for (const [id, activity] of activities) {
    if (dropActivities.has(id)) continue;
    for (const profile of kept.get(id) ?? activity.effects ?? []) {
      if (profile._id) usedEffects.add(profile._id);
      riderEffects(profile).forEach((rider) => usedEffects.add(rider));
    }
  }
  const usedBefore = new Set<string>();
  for (const [, activity] of activities) {
    for (const profile of activity.effects ?? []) {
      if (profile._id) usedBefore.add(profile._id);
      riderEffects(profile).forEach((rider) => usedBefore.add(rider));
    }
  }
  const dropEffects = new Set([...usedBefore].filter((id) => !usedEffects.has(id)));

  for (const id of dropActivities) {
    if (activities.some(([activityId]) => activityId === id)) changes[`system.activities.${id}`] = _del;
  }
  // embedded effects are read-only to updateSource, but the pending document's source is what the
  // create request sends
  if (spell._source && effects.some((effect) => dropEffects.has(effect._id ?? ""))) {
    spell._source.effects = effects.filter((effect) => !dropEffects.has(effect._id ?? ""));
  }
  const riders = spell._source?.flags?.dnd5e?.riders;
  if (riders && (dropActivities.size > 0 || dropEffects.size > 0)) {
    changes["flags.dnd5e.riders"] = {
      activity: (riders.activity ?? []).filter((id) => !dropActivities.has(id)),
      effect: (riders.effect ?? []).filter((id) => !dropEffects.has(id)),
    };
  }
  if (Object.keys(changes).length > 0) spell.updateSource(changes);
}
