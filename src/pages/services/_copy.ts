/**
 * Edited copy for the services pages. Every fact comes from content/services.json,
 * where description, intro and customerIntro overlap heavily.
 * summary: one line on /services. lead: opening line of the detail page.
 * body: what the client gets. tools: named tools, platforms and standards from `tags`.
 * projects: only where the project record names the same technology.
 */
interface Copy { summary: string; lead: string; body: string; tools?: string; projects?: string[] }

export { sentence } from '../../lib/content';

export const copy: Record<string, Copy> = {
  'hardware-pcb-design': {
    summary: 'Schematics, component selection, multi-layer layout and prototype bring-up, reviewed for manufacture.',
    lead: 'We take product ideas from a first sketch to a production-ready PCB, for consumer, industrial and ruggedized products.',
    body: 'One team carries the board from architecture and schematic design through bring-up and production review. We design around your constraints from day one: cost, size, performance, thermals, compliance and sourcing.',
    tools: 'KiCad, Altium',
  },
  'power-electronics-design': {
    summary: 'Power conversion, battery management, solar and EV charging hardware built for efficiency and reliability.',
    lead: 'We design power electronics that stay stable, cool and efficient under real load conditions.',
    body: 'Bring us in when the power architecture directly affects safety, efficiency, battery life, charging behavior or reliability in the field.',
    tools: 'SMPS, MPPT, BMS, DC-DC converters, EV charging, solar',
  },
  'low-power-design': {
    summary: 'System-level power analysis and sleep strategy for devices that need to run for years on a battery.',
    lead: 'Battery life is rarely solved by one firmware trick. We work on it across hardware selection, radio behavior, sensing cadence and software state.',
    body: 'This is the right fit if your product needs to last months or years in the field without frequent maintenance, charging or battery replacement.',
    tools: 'LoRa, NB-IoT, energy harvesting',
    projects: ['esp-now-remote', 'ble-agriculture-sensor-platform'],
  },
  'enclosure-design': {
    summary: 'Mechanical housings designed around your electronics, from 3D-printed prototypes to injection moulding.',
    lead: 'An enclosure shapes how customers experience the product and how the electronics survive outside the lab. We design housings that work with what is inside them.',
    body: 'Each concept accounts for assembly, cable routing, thermal behavior, ingress protection and the move from prototype to production tooling.',
    tools: 'SolidWorks, Fusion 360, 3D printing, injection moulding, IP ratings',
  },
  'manufacturing-support': {
    summary: 'DFM reviews, BOM preparation, factory liaison and functional test jigs for the move into production.',
    lead: 'A design is not finished when the prototype works. We help move it into repeatable production with fewer surprises.',
    body: 'You get practical help with documentation, BOM quality, production files, test strategy and factory coordination, so launch risk comes down before volume starts.',
  },
  'firmware-engineering': {
    summary: 'Production-grade firmware for microcontrollers and SoCs, tested and written to be maintained.',
    lead: 'We write firmware that keeps hardware dependable in the field, with deterministic performance and efficient use of resources.',
    body: 'For you, that means fewer field failures, cleaner integration between hardware and software, and a codebase that is easier to extend as the product matures.',
    tools: 'ARM Cortex-M, ESP32, AVR, FreeRTOS, Zephyr RTOS, bare metal',
    projects: ['ble-agriculture-sensor-platform', 'rs485-smart-shade-controller'],
  },
  'embedded-linux': {
    summary: 'Custom Linux for embedded hardware: board support packages, kernel drivers and hardened OS images.',
    lead: 'When your product runs Linux, you need more than an image that boots. We build platforms tuned for performance, updates and security.',
    body: 'You get operating system images, board support and deployment workflows made for your hardware, so your product requirements do not have to bend around an off-the-shelf stack.',
    tools: 'Yocto, Buildroot, OpenWrt',
    projects: ['mini-pos'],
  },
  'custom-embedded-systems': {
    summary: 'Complete embedded products from concept to manufacturing-ready design, including industrial protocols.',
    lead: 'We build the whole embedded system when the problem is bigger than a board or a firmware image: electronics, communication interfaces, system logic and deployment context.',
    body: 'If you work in industrial, energy or infrastructure environments, you get one engineering partner who understands both the embedded core and the system it has to integrate with.',
    tools: 'Modbus, RS485, CAN',
    projects: ['rs485-smart-shade-controller'],
  },
  'fintech-firmware-development': {
    summary: 'Firmware for payment terminals and their peripherals, including EMV and ISO 8583 integration.',
    lead: 'We build the embedded software layer for card-present payment hardware and the devices that support it.',
    body: 'Payment devices demand strict protocol handling and disciplined security. Our team knows how to integrate readers, PIN pads, printers and transaction flows, and does not treat payment firmware like generic embedded work.',
    tools: 'ISO 8583, EMV, PCI-DSS',
    projects: ['mini-pos'],
  },
  'mechatronics-rd': {
    summary: 'Research and prototyping for motor control, sensor fusion, actuators and closed-loop systems.',
    lead: 'Some products only work when mechanics, electronics and software are designed together. We prototype and iterate on systems where control behavior matters as much as hardware choice.',
    body: 'Choose this for experimental development, proof-of-concept work or product engineering in robotics, automation and smart electromechanical devices.',
  },
  'wireless-technology-integration': {
    summary: 'BLE, WiFi, Zigbee, Thread, Matter and cellular, from single peripherals to border routers.',
    lead: 'Wireless is where many connected products fail in practice. We design the radio stack, provisioning flows and network behavior that dependable deployment needs.',
    body: 'We help you choose a protocol for range, power, throughput and ecosystem fit, then implement and validate it on your hardware.',
    tools: 'BLE, Matter, Thread, Zigbee, WiFi, cellular IoT, satellite',
    projects: ['matter-over-thread-smart-lighting', 'custom-zigbee-coordinator-gateway'],
  },
  'iot-cloud-platform-integration': {
    summary: 'The cloud behind your device: MQTT, AWS IoT Core, dashboards, OTA servers and management APIs.',
    lead: 'We build the backend systems that turn raw device traffic into secure, observable product infrastructure.',
    body: 'You get a complete path from device to dashboard, covering provisioning, telemetry, alerting, OTA workflows and APIs that your internal teams or end users can actually use.',
    tools: 'AWS IoT, ThingsBoard, MQTT, REST APIs',
    projects: ['ev-charging-smart-plug', 'ezlopi-iot-platform'],
  },
  'open-source-customization': {
    summary: 'Tasmota, WLED and ESPHome adapted for OEM products, with custom drivers and private builds.',
    lead: 'The fastest route is not always greenfield development. We customize proven open-source firmware when that gets you to market sooner and at lower cost.',
    body: 'You keep the benefit of an existing ecosystem without being boxed in by its defaults. We adapt the codebase to your hardware, branding, cloud stack and product behavior.',
    tools: 'Tasmota, WLED, ESPHome',
    projects: ['addressable-audio-reactive-lighting', 'ev-charging-smart-plug'],
  },
  'web-application-development': {
    summary: 'Device portals, sensor dashboards and customer-facing web applications for connected hardware.',
    lead: 'We build the web applications that make connected products usable, from internal tools to real-time interfaces built around device data.',
    body: 'The interface, data model and workflows are designed together, so the web experience stays in step with your backend and your hardware.',
    tools: 'React, Next.js, Node.js, REST APIs',
  },
  'mobile-application-development': {
    summary: 'iOS and Android apps with BLE pairing, WiFi provisioning, OTA updates and live device data.',
    lead: 'We build iOS and Android apps that talk to hardware fluently, from first pairing to everyday control.',
    body: 'Your users get an app that is easy to live with, and one that still handles the edge cases connected hardware brings to onboarding and daily operation.',
    tools: 'iOS, Android, React Native, BLE, WiFi provisioning, push notifications',
    projects: ['matter-over-thread-smart-lighting', 'ble-mesh-smart-lighting'],
  },
  'desktop-application-development': {
    summary: 'Configuration software, firmware flashers, production tools and diagnostics for technical teams.',
    lead: 'Some workflows still belong on the desktop, especially in factories, labs and operations. We build tools for the engineers, technicians and operators who run them.',
    body: 'A good fit when you need internal or user-facing software that communicates directly with hardware over USB, serial or local networks.',
    tools: 'Qt, Electron, C++, Python',
  },
  'commissioning-deployment': {
    summary: 'On-site commissioning, integration testing, staff training and formal handover at go-live.',
    lead: 'Shipping hardware or software is not the same as delivering a working deployment. We see projects through to go-live.',
    body: 'The engineers supporting your rollout understand the full product stack, so they can resolve integration issues there and then during commissioning.',
  },
  'after-market-support': {
    summary: 'Firmware updates, bug fixes, remote diagnostics and long-term support for deployed products.',
    lead: 'Products need support after launch to stay reliable and secure. We maintain deployed fleets and help products evolve after initial delivery.',
    body: 'One support partner handles firmware revisions, remote investigation, update planning and the practical maintenance of your live deployments, including long-term SLA engagements.',
  },
};
