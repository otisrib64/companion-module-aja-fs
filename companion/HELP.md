## AJA FS2, FS4 and FS-HDR

Controls AJA FS frame synchronizers and converters through the same HTTP interface as their web page.

### Configuration

- **Target IP** and **HTTP Port** (normally 80)
- **Model**: _Detect_ asks the device. Select the model to see its actions while the device is offline. The same command
  code has different meanings on each model, so the module refuses to work with a device that is not the selected model.

The connection is only green while the device answers. While it is offline, nothing is sent and the variables are empty.

### Actions

- **All models**: recall and save preset, genlock source, video input, output format, freeze, loss of input, test pattern,
  background fill, matte, up/down convert, ProcAmp, RGB color corrector and video legalizer.
- **FS4 and FS-HDR**: HDR transform, dynamic range, HDR and Film color, LUTs, audio output and audio embed map.
- **Set Parameter (advanced)**: writes any parameter, without checks. Wrong values can take the output off air.

Good to know:

- Every command is confirmed with the value the device reports back. Failures go to the connection log.
- ProcAmp and color corrector settings are stored per video input: they change the input that is selected at that moment.
- _Output Format_ only accepts formats of the current frame rate mode (59.94, 50 or 60).
- On the FS4 and FS-HDR, channel actions need HD/SD Four Channel mode.
- Items marked _unverified_ come from newer firmware and were not checked against a device description.

### Feedbacks

Device connected, signal detected (channel or SDI input), video input selected, output frozen, test pattern on and genlock
source selected. They also follow changes made on the front panel and on the web page.

### Variables

Device name, model, software version, reference, genlock source, frame rate mode, and for each channel the input, detected
format, output format, freeze and test pattern. The FS4 and FS-HDR also have the SDI input formats, operating mode and HDR
settings.
