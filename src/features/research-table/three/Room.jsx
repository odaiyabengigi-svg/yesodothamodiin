import { useLayoutEffect } from 'react'
import { MeshBasicMaterial, MeshPhysicalMaterial } from 'three'

/* חומרים שהקוד מכוונן מעבר למה שיוצא מ-Blender: הזכוכית של הכדור ושל
   הזכוכית המגדלת (שקיפות ועובי), טבעת הטורקיז שמתחת לכדור (זוהר שאינו
   מושפע מתאורה), והאדמה שבתוך הכדור (זוהר עצמי קל, כדי שתיקרא מבעד
   לזכוכית). כל השאר — כפי שנבנה. */
const NO_SHADOW = /^(Room_|Globe_Glass|Globe_Ring|LightTable_Panel|CaseFile_Lens$)/

export default function Room({ gltf, onReady }) {
  useLayoutEffect(() => {
    const glass = new MeshPhysicalMaterial({
      color: '#eef8f9',
      roughness: 0.04,
      metalness: 0,
      transmission: 1,
      thickness: 0.32,
      ior: 1.24,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.6,
      attenuationColor: '#d7f1f1',
      attenuationDistance: 2.5,
      /* מה שבתוך הכיפה (רשת הקשרים) מצויר אחריה ואינו נחסם בה */
      depthWrite: false,
    })
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = !NO_SHADOW.test(o.name)
      o.receiveShadow = true
      if (o.name === 'Globe_Glass' || o.name === 'CaseFile_Lens') o.material = glass
      if (o.name === 'Globe_Ring') o.material = new MeshBasicMaterial({ color: '#45e3df', toneMapped: false })
      if (o.name === 'Globe_Earth') {
        const m = o.material.clone()
        m.emissive.set('#ffffff')
        m.emissiveMap = m.map
        m.emissiveIntensity = 0.35
        o.material = m
      }
      if (o.name === 'LightTable_Panel') {
        o.material = o.material.clone()
        o.material.emissiveIntensity = 1.15
      }
    })
    onReady?.()
  }, [gltf, onReady])

  return <primitive object={gltf.scene} />
}
