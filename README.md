# Pocket Daily website & support

Public introduction, Korean/English user guide, privacy policy, third-party
notices and introduction video for Pocket Daily.

- Website: https://pocket-daily.foundby.kr/
- 한국어: https://pocket-daily.foundby.kr/ko/
- Support: https://github.com/puritysb/pocket-daily-site/issues

The commercial app's source repository is private. This repository contains no
application source, signing materials, private hardware logs or app/firmware
distribution packages. Publishing the guide does not announce binary availability.

The introduction edits actual development-build demo screenshots with synthesized Korean
narration and bilingual captions. A separate 29.5-second simulator recording shows
original article saving, reading and transfer preparation, with bilingual
captions and no audio. Two development-preview clips show the next app/firmware update: an actual
offline app demo recording and a separate native-render sequence using original
public demo content. The latter is not hardware footage or an interaction recording.
None of these videos claims completed physical-reader delivery. The app and screenshots belong to Pocket Daily;
third-party components retain their respective license notices.

Pushing to main runs the Pages workflow in `.github/workflows/pages.yml`.
It publishes the static files from that commit at the existing custom domain.
Keep the workflow and CNAME in this repository when importing an update.
The private app repository exports only the files on its public content list.
Do not import private documents here.
