package com.mikva.app.wear;

import androidx.wear.tiles.TileService;
import com.google.android.gms.wearable.DataEventBuffer;
import com.google.android.gms.wearable.WearableListenerService;

/** כשהטלפון שולח מצב חדש, הווידג׳ט מתעדכן גם כשהאפליקציה סגורה. */
public class StateListener extends WearableListenerService {
    @Override
    public void onDataChanged(DataEventBuffer events) {
        TileService.getUpdater(this).requestUpdate(MikvaTile.class);
    }
}
