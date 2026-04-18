import xml.etree.ElementTree as ET
from pathlib import Path
from ..config import GPX_DIR


def parse_gpx_directory(gpx_dir: str = None):
    """Parse all GPX files in the workout-routes directory."""
    gpx_dir = Path(gpx_dir or GPX_DIR)
    if not gpx_dir.exists():
        return []

    routes = []
    for gpx_file in sorted(gpx_dir.glob("*.gpx")):
        try:
            route = parse_single_gpx(gpx_file)
            if route:
                routes.append(route)
        except Exception as e:
            print(f"Error parsing {gpx_file}: {e}")
    return routes


def parse_single_gpx(file_path: Path):
    """Parse a single GPX file and return route data."""
    try:
        tree = ET.parse(file_path)
        root = tree.getroot()
    except Exception:
        return None

    ns = {"gp": "http://www.topografix.com/GPX/1/1"}
    points = []

    name_elem = root.find(".//gp:name", ns)
    name = name_elem.text if name_elem is not None else file_path.stem

    for trkpt in root.findall(".//gp:trkpt", ns):
        lat = trkpt.get("lat")
        lon = trkpt.get("lon")
        if lat is None or lon is None:
            continue

        point = {
            "lat": float(lat),
            "lon": float(lon),
        }

        ele_elem = trkpt.find("gp:ele", ns)
        if ele_elem is not None and ele_elem.text:
            point["elevation"] = float(ele_elem.text)

        time_elem = trkpt.find("gp:time", ns)
        if time_elem is not None and time_elem.text:
            point["time"] = time_elem.text

        ext = trkpt.find("gp:extensions", ns)
        if ext is not None:
            for child in ext:
                tag = child.tag.split("}")[-1] if "}" in child.tag else child.tag
                if tag in ("speed", "course", "hAcc", "vAcc") and child.text:
                    point[tag] = float(child.text)

        points.append(point)

    if not points:
        return None

    return {
        "name": name,
        "file": file_path.name,
        "points": points,
        "start_time": points[0].get("time"),
        "end_time": points[-1].get("time"),
        "start_lat": points[0]["lat"],
        "start_lon": points[0]["lon"],
        "total_distance": calculate_distance(points),
    }


def calculate_distance(points):
    """Calculate total distance of a route in meters."""
    import math
    total = 0.0
    for i in range(1, len(points)):
        total += haversine(
            points[i-1]["lat"], points[i-1]["lon"],
            points[i]["lat"], points[i]["lon"]
        )
    return total


def haversine(lat1, lon1, lat2, lon2):
    """Calculate distance between two points using Haversine formula."""
    import math
    R = 6371000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi/2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda/2)**2
    return 2 * R * math.atan2(math.sqrt(a), math.sqrt(1-a))


def gpx_to_geojson(gpx_data):
    """Convert parsed GPX data to GeoJSON format."""
    if not gpx_data or not gpx_data.get("points"):
        return None

    return {
        "type": "Feature",
        "geometry": {
            "type": "LineString",
            "coordinates": [[p["lon"], p["lat"]] for p in gpx_data["points"]]
        },
        "properties": {
            "name": gpx_data["name"],
            "distance": gpx_data.get("total_distance"),
            "start_time": gpx_data.get("start_time"),
            "end_time": gpx_data.get("end_time"),
        }
    }
