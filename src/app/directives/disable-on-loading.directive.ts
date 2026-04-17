import { Directive, ElementRef, Renderer2 } from '@angular/core';
import { Subscription } from 'rxjs';
import { LoadingService } from '../services/loading.service';

@Directive({
  selector: '[disableOnLoading]',
  standalone: true
})
export class DisableOnLoadingDirective {

  private sub!: Subscription;

  constructor(
    private el: ElementRef,
    private renderer: Renderer2,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.sub = this.loadingService.loading$.subscribe((isLoading) => {
      if (isLoading) {
        this.renderer.setAttribute(this.el.nativeElement, 'disabled', 'true');
        this.renderer.addClass(this.el.nativeElement, 'opacity-50');
        this.renderer.addClass(this.el.nativeElement, 'cursor-not-allowed');
      } else {
        this.renderer.removeAttribute(this.el.nativeElement, 'disabled');
        this.renderer.removeClass(this.el.nativeElement, 'opacity-50');
        this.renderer.removeClass(this.el.nativeElement, 'cursor-not-allowed');
      }
    });
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }
}
