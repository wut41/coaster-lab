#!/usr/bin/env python3
"""Coaster Playground Hub: import the original development screenshots into the Time Machine.

    python3 hub/tools/import_shots.py [--project-files /mnt/project-files]

Each picture below was taken during development of the version it is listed under, and is kept with that version's
report or upgrade notes. This copies a resized WebP of each (max 1200 px wide) into hub/src/assets/shots/ and writes
hub/content/generated/shots.json with the caption and where the original lives. Pictures of sign-in screens, owner tools
and security settings are deliberately left out. Needs Pillow.
"""
import json, os, sys
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PF = sys.argv[sys.argv.index('--project-files') + 1] if '--project-files' in sys.argv else os.environ.get('HUB_PROJECT_FILES', '/mnt/project-files')
OUT = os.path.join(ROOT, 'hub/src/assets/shots')

# (version id, source, caption, pair) — pair names a "before" picture for the compare slider
SHOTS = [
    ('v10-0', 'repo:docs/report-10.0/v10_park_live.jpg', 'My Park running with live visitors', None),
    ('v10-0', 'repo:docs/report-10.0/v10_park_night.jpg', 'My Park at night', None),
    ('v10-0', 'repo:docs/report-10.0/v10_park_storm.jpg', 'A storm rolls over the park', None),
    ('v10-0', 'repo:docs/report-10.0/ride_Hydra_orbit.jpg', 'Hydra from the orbit camera', None),
    ('v10-0', 'repo:docs/report-10.0/v10_nova_giant.jpg', 'Nova, one of the ten new coasters', None),
    ('v10-0', 'repo:docs/report-10.0/v10_size_844x390.jpg', 'Phone, landscape', None),
    ('v10-1', 'repo:docs/report-10.1/v101_builder_1200x800.jpg', 'Track Builder 6', None),
    ('v10-1', 'repo:docs/report-10.1/v101_reports_1200x800.jpg', 'Park reports', None),
    ('v10-1', 'repo:docs/report-10.1/v101_advisor_1200x800.jpg', 'The park advisor', None),
    ('v10-1', 'repo:docs/report-10.1/v101_visitors_1200x800.jpg', 'Visitors', None),
    ('v10-1', 'repo:docs/report-10.1/v101_builder_390x844.jpg', 'Track Builder on a phone', None),
    ('v10-3', 'pf:screenshots/v10_3/hd_ride_day.jpg', 'Ambient occlusion on a daytime ride', None),
    ('v10-3', 'pf:screenshots/v10_3/hd_ride_desert.jpg', 'Desert scene with the new shading', None),
    ('v10-3', 'pf:screenshots/v10_3/hd_mypark.jpg', 'My Park with ambient occlusion', None),
    ('v10-4', 'pf:screenshots/v10_3/train_before_after_v10_4.jpg', 'Trains before and after 10.4', None),
    ('v10-5', 'pf:screenshots/v10_3/riders_v10_5_closeup.jpg', 'Sculpted riders up close', None),
    ('v10-5', 'pf:screenshots/v10_3/riders_before_after_v10_5.jpg', 'Riders before and after 10.5', None),
    ('v10-5', 'pf:screenshots/v10_3/riders_v10_5_all_trains.jpg', 'Sculpted riders on every train type', None),
    ('v10-6', 'pf:screenshots/v10_6/after_park.png', 'The park after the squad fixes', 'pf:screenshots/v10_6/before_park.png'),
    ('v10-6', 'pf:screenshots/v10_6/after_faces.png', 'Faces after the squad fixes', 'pf:screenshots/v10_6/before_faces.png'),
    ('v10-6', 'pf:screenshots/v10_6/after_shops.png', 'Shops after the squad fixes', 'pf:screenshots/v10_6/before_shops.png'),
    ('v10-7', 'pf:screenshots/v10_7/v10_7_bubbles_park_desktop.jpg', 'Visitors say what they want', None),
    ('v10-7', 'pf:screenshots/v10_7/v10_7_staff_at_work_desktop.jpg', 'Staff at work', None),
    ('v10-7', 'pf:screenshots/v10_7/v10_7_staff_card_phone.jpg', 'A staff card on a phone', None),
    ('v10-8', 'pf:screenshots/v10_8/preview_station_night_lights.png', 'Holiday lights on the station at night', 'pf:screenshots/v10_8/preview_station_day.png'),
    ('v10-8', 'pf:screenshots/v10_8/mypark_gate_night.png', 'My Park gate in Holiday Mode at night', 'pf:screenshots/v10_8/mypark_gate_day.png'),
    ('v10-8', 'pf:screenshots/v10_8/preview_santa_hats_train.png', 'Santa hats on the riders', None),
    ('v10-8', 'pf:screenshots/v10_7_pov/desktop_recording.png', 'The POV recorder, recording', None),
    ('v10-8', 'pf:screenshots/v10_7_trackcode/desktop_2_share.png', 'Sharing a Track Code', None),
    ('v10-10-0', 'pf:coaster-lab-v10_10_0/screenshots/systems/final_mypark.png', 'My Park with the merged look', 'pf:coaster-lab-v10_10_0/screenshots/systems/base_mypark.png'),
    ('v10-10-0', 'pf:coaster-lab-v10_10_0/screenshots/systems/final_builder_ride.png', 'A Track Builder ride with the merged look', 'pf:coaster-lab-v10_10_0/screenshots/systems/base_builder_ride.png'),
    ('v10-10-0', 'pf:coaster-lab-v10_10_0/screenshots/systems/final_hol_orbit.png', 'Holiday Mode from the orbit camera', 'pf:coaster-lab-v10_10_0/screenshots/systems/base_hol_orbit.png'),
    ('v10-10-0', 'pf:coaster-lab-v10_10_0/screenshots/systems/final_studio.png', 'The studio view', 'pf:coaster-lab-v10_10_0/screenshots/systems/base_studio.png'),
    ('v10-10-0', 'pf:coaster-lab-v10_10_0/screenshots/compare/cmp_chase.png', 'Chase camera', None),
]


def src_path(ref):
    kind, rel = ref.split(':', 1)
    return (os.path.join(ROOT, rel) if kind == 'repo' else os.path.join(PF, rel)), (rel if kind == 'repo' else 'Claude Duet project files: ' + rel)


def convert(ref, vid):
    path, where = src_path(ref)
    if not os.path.exists(path):
        return None
    name = os.path.splitext(os.path.basename(path))[0] + '.webp'
    os.makedirs(os.path.join(OUT, vid), exist_ok=True)
    im = Image.open(path).convert('RGB')
    w, h = im.size
    if w > 1200:
        im = im.resize((1200, round(h * 1200 / w)), Image.LANCZOS)
    im.save(os.path.join(OUT, vid, name), 'WEBP', quality=72, method=6)
    return {'image': f'assets/shots/{vid}/{name}', 'width': im.size[0], 'height': im.size[1], 'original': where, 'originalSize': [w, h]}


def main():
    out, missing = {}, []
    for vid, ref, caption, pair in SHOTS:
        shot = convert(ref, vid)
        if not shot:
            missing.append(ref)
            continue
        shot['caption'] = caption
        if pair:
            before = convert(pair, vid)
            if before:
                shot['before'] = before
        out.setdefault(vid, []).append(shot)
    data = {'generatedBy': 'hub/tools/import_shots.py', 'note': 'Original development screenshots, resized. Each one was taken for the version it is listed under.', 'versions': out, 'missing': missing}
    with open(os.path.join(ROOT, 'hub/content/generated/shots.json'), 'w') as f:
        json.dump(data, f, indent=1)
        f.write('\n')
    print(sum(len(v) for v in out.values()), 'screenshots;', len(missing), 'missing')


if __name__ == '__main__':
    main()
