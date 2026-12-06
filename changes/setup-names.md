### Added

- Named controls in a setup (decision 017): a device's profile may keep its named controls (`DeviceProfile.controls`, optional), read field by field (`readNamedControls`), named and let go (`withControl`, `withoutControl`), read and indexed (`controlsOf`, `controlIndexOf`); a setup's file carries them with its devices' profiles. A book or a file without names is written as before, and a reader from before drops the field. `CONTROL_KINDS`, the kinds a named control may be (the panels' `BINDING_KINDS`, spelled apart so `named.ts` imports no value from the panels).
