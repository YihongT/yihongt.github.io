# Models

`cat.glb` is the cat from "Animal Pack Vol. 2" by Quaternius (https://quaternius.com), released under CC0 1.0
(public domain). It was converted from the pack's `Cat.fbx` to binary glTF with FBX2glTF, keeping its skeleton and
its two animations (Idle, Walking). `assets/js/sail.js` recolours it and reshapes its ears and tail at load time
to make the two cats that turn up on the islands of Voyage, the sailing game on the homepage.

`assets/js/lib/three.r128.min.js` and `assets/js/lib/GLTFLoader.r128.js` are three.js r128 and its glTF loader (MIT licence),
unchanged. They are kept here, rather than loaded from a CDN, so the game needs nothing but this site to run.
