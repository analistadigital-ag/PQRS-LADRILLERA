import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  SimpleChanges,
  OnChanges,
  OnDestroy
} from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-modals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './modals.component.html',
})
export class ModalsComponent implements OnChanges, OnDestroy {

  private static openModals = 0;

  @Input() isVisible = false;
  @Input() title = 'Modal';
  @Input() showFooter = true;
  @Input() overflow = '';
  @Input() maxWidth = 'max-w-lg';

  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<void>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible']) {
      if (this.isVisible) {
        ModalsComponent.openModals++;
        document.body.classList.add('overflow-hidden');
      } else {
        this.closeBodyScroll();
      }
    }
  }

  ngOnDestroy(): void {
    this.closeBodyScroll(true);
  }

  private closeBodyScroll(force = false) {
    if (force || ModalsComponent.openModals > 0) {
      ModalsComponent.openModals--;
    }

    if (ModalsComponent.openModals <= 0) {
      document.body.classList.remove('overflow-hidden');
      ModalsComponent.openModals = 0;
    }
  }

  closeModal() {
    this.close.emit();
  }

  onConfirm() {
    this.confirm.emit();
    this.closeModal();
  }
}
