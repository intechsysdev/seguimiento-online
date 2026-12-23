/** Tipos de MobiControl (SOTI), migrados de Models/MobiControl.
 * Son los campos que entrega MobiControlController en el API de Seguridad. */

export interface DeviceInformationE {
  DeviceId: string;
  DeviceName: string;
  IsAgentOnline: boolean;
  LastAgentConnectTime: string;
  NetworkRSSI: number;
  BatteryStatus: number;
}

export interface DeviceLastLocationE {
  DeviceId: string;
  Latitude: number;
  Longitude: number;
  CollectionTimestamp: string;
}

export interface LocationE {
  Latitude: number;
  Longitude: number;
  Altitude: number;
  Speed: number;
  Heading: number;
  DeviceId: string;
  Timestamp: string;
}
